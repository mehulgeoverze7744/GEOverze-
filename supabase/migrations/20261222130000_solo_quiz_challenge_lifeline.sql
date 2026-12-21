-- Solo Quiz guided/challenge split: first N questions include options for free.
-- Challenge-phase questions may spend 1 credit via the existing lifeline RPC.
-- PvP/Multiplayer omit p_play_mode so they keep the previous emoji-quiz behaviour.

CREATE OR REPLACE FUNCTION public.solo_quiz_guided_question_count()
RETURNS integer
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT 5;
$$;

COMMENT ON FUNCTION public.solo_quiz_guided_question_count() IS
  'Solo Quiz questions at this position or below show multiple-choice options for free. Raise to 6 without rewriting play logic.';

REVOKE ALL ON FUNCTION public.solo_quiz_guided_question_count() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.solo_quiz_guided_question_count() TO authenticated;

DROP FUNCTION IF EXISTS public.activate_emoji_quiz_lifeline(UUID, TEXT, UUID);

CREATE OR REPLACE FUNCTION public.activate_emoji_quiz_lifeline(
  p_attempt_id  UUID,
  p_quiz_id     TEXT,
  p_question_id UUID,
  p_play_mode   TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id          UUID;
  v_existing         public.quiz_lifeline_activations%ROWTYPE;
  v_balance          INTEGER;
  v_idempotency_key  TEXT;
  v_spend_result     JSONB;
  v_activation_id    UUID;
  v_q_exists         BOOLEAN;
  v_q_type           TEXT;
  v_q_options        JSONB;
  v_q_accepted       TEXT[];
  v_q_position       INTEGER;
  v_attempt_user     UUID;
  v_attempt_quiz     TEXT;
  v_options          JSONB;
  v_correct          TEXT;
  v_labels           TEXT[];
  v_fallbacks        TEXT[] := ARRAY['Brazil', 'Canada', 'Egypt', 'India', 'Kenya', 'Norway', 'Spain', 'Vietnam'];
  v_label            TEXT;
  v_guided_count     INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000';
  END IF;

  IF p_attempt_id IS NULL OR p_quiz_id IS NULL OR btrim(p_quiz_id) = '' OR p_question_id IS NULL THEN
    RAISE EXCEPTION 'attempt_id, quiz_id and question_id are required' USING ERRCODE = '22023';
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtext('emoji_quiz_lifeline'),
    hashtext(v_user_id::text || ':' || p_attempt_id::text || ':' || p_question_id::text)
  );

  IF NOT EXISTS (SELECT 1 FROM public.quizzes q WHERE q.id = p_quiz_id) THEN
    RAISE EXCEPTION 'Quiz not found' USING ERRCODE = '22023';
  END IF;

  SELECT
    TRUE,
    qq.type::text,
    COALESCE(qq.options, '[]'::jsonb),
    qq.accepted,
    qq.position
  INTO v_q_exists, v_q_type, v_q_options, v_q_accepted, v_q_position
  FROM public.quiz_questions qq
  WHERE qq.id = p_question_id
    AND qq.quiz_id = p_quiz_id;

  IF v_q_exists IS NOT TRUE THEN
    RAISE EXCEPTION 'Question not found for quiz' USING ERRCODE = '22023';
  END IF;

  IF v_q_type NOT IN ('single', 'typed', 'image') THEN
    RAISE EXCEPTION 'Lifeline is not available for this question' USING ERRCODE = '22023';
  END IF;

  v_guided_count := public.solo_quiz_guided_question_count();
  IF lower(coalesce(p_play_mode, '')) = 'solo'
     AND v_q_position IS NOT NULL
     AND v_q_position <= v_guided_count THEN
    RAISE EXCEPTION 'Lifeline is not available during guided questions' USING ERRCODE = '22023';
  END IF;

  SELECT qa.user_id, qa.quiz_id
  INTO v_attempt_user, v_attempt_quiz
  FROM public.quiz_attempts qa
  WHERE qa.attempt_id = p_attempt_id;

  IF FOUND THEN
    IF v_attempt_user IS DISTINCT FROM v_user_id THEN
      RAISE EXCEPTION 'Quiz attempt not found' USING ERRCODE = '42501';
    END IF;
    IF v_attempt_quiz IS DISTINCT FROM p_quiz_id THEN
      RAISE EXCEPTION 'Quiz does not match this attempt' USING ERRCODE = '22023';
    END IF;
  END IF;

  SELECT *
  INTO v_existing
  FROM public.quiz_lifeline_activations qla
  WHERE qla.user_id = v_user_id
    AND qla.attempt_id = p_attempt_id
    AND qla.question_id = p_question_id;

  IF FOUND THEN
    SELECT up.credits INTO v_balance
    FROM public.user_progression up
    WHERE up.user_id = v_user_id;

    RETURN jsonb_build_object(
      'activated', true,
      'already_activated', true,
      'new_balance', COALESCE(v_balance, 0),
      'credits_spent', 0,
      'options', COALESCE(v_existing.revealed_options, '[]'::jsonb)
    );
  END IF;

  IF v_q_type IN ('single', 'image') THEN
    SELECT COALESCE(jsonb_agg(elem ORDER BY md5(p_attempt_id::text || elem::text)), '[]'::jsonb)
    INTO v_options
    FROM jsonb_array_elements(COALESCE(v_q_options, '[]'::jsonb)) AS elem;

    IF v_options IS NULL OR jsonb_array_length(v_options) < 2 THEN
      RAISE EXCEPTION 'Lifeline is not available for this question' USING ERRCODE = '22023';
    END IF;
  ELSE
    v_correct := COALESCE(v_q_accepted[1], '');
    IF btrim(v_correct) = '' THEN
      RAISE EXCEPTION 'Lifeline is not available for this question' USING ERRCODE = '22023';
    END IF;

    v_labels := ARRAY[v_correct];

    FOR v_label IN
      SELECT x.label
      FROM (
        SELECT DISTINCT trim(qq.accepted[1]) AS label
        FROM public.quiz_questions qq
        WHERE qq.quiz_id = p_quiz_id
          AND qq.id <> p_question_id
          AND qq.accepted IS NOT NULL
          AND cardinality(qq.accepted) > 0
          AND lower(trim(qq.accepted[1])) <> lower(trim(v_correct))
        LIMIT 8
      ) x
      ORDER BY md5(p_attempt_id::text || x.label)
    LOOP
      EXIT WHEN cardinality(v_labels) >= 4;
      IF v_label IS NULL OR btrim(v_label) = '' THEN
        CONTINUE;
      END IF;
      IF EXISTS (
        SELECT 1 FROM unnest(v_labels) l WHERE lower(trim(l)) = lower(trim(v_label))
      ) THEN
        CONTINUE;
      END IF;
      v_labels := v_labels || v_label;
    END LOOP;

    FOR v_label IN
      SELECT x.label
      FROM (
        SELECT DISTINCT trim(elem->>'label') AS label
        FROM public.quiz_questions qq
        CROSS JOIN LATERAL jsonb_array_elements(COALESCE(qq.options, '[]'::jsonb)) AS elem
        WHERE qq.quiz_id = p_quiz_id
          AND qq.id <> p_question_id
          AND coalesce(elem->>'label', '') <> ''
          AND lower(trim(elem->>'label')) <> lower(trim(v_correct))
        LIMIT 12
      ) x
      ORDER BY md5(p_attempt_id::text || x.label)
    LOOP
      EXIT WHEN cardinality(v_labels) >= 4;
      IF v_label IS NULL OR btrim(v_label) = '' THEN
        CONTINUE;
      END IF;
      IF EXISTS (
        SELECT 1 FROM unnest(v_labels) l WHERE lower(trim(l)) = lower(trim(v_label))
      ) THEN
        CONTINUE;
      END IF;
      v_labels := v_labels || v_label;
    END LOOP;

    FOREACH v_label IN ARRAY v_fallbacks
    LOOP
      EXIT WHEN cardinality(v_labels) >= 4;
      IF lower(trim(v_label)) = lower(trim(v_correct)) THEN
        CONTINUE;
      END IF;
      IF EXISTS (
        SELECT 1 FROM unnest(v_labels) l WHERE lower(trim(l)) = lower(trim(v_label))
      ) THEN
        CONTINUE;
      END IF;
      v_labels := v_labels || v_label;
    END LOOP;

    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object('id', 'lifeline-' || (ord - 1)::text, 'label', lab)
        ORDER BY md5(p_attempt_id::text || lab)
      ),
      '[]'::jsonb
    )
    INTO v_options
    FROM unnest(v_labels) WITH ORDINALITY AS t(lab, ord);
  END IF;

  SELECT up.credits
  INTO v_balance
  FROM public.user_progression up
  WHERE up.user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'user_progression row not found' USING ERRCODE = 'P0001';
  END IF;

  IF v_balance < 1 THEN
    RETURN jsonb_build_object(
      'activated', false,
      'insufficient_credits', true,
      'new_balance', v_balance,
      'credits_spent', 0,
      'options', '[]'::jsonb
    );
  END IF;

  v_idempotency_key := 'lifeline:' || p_attempt_id::text || ':' || p_question_id::text;
  v_activation_id := (
    substr(md5(v_idempotency_key), 1, 8) || '-' ||
    substr(md5(v_idempotency_key), 9, 4) || '-' ||
    substr(md5(v_idempotency_key), 13, 4) || '-' ||
    substr(md5(v_idempotency_key), 17, 4) || '-' ||
    substr(md5(v_idempotency_key), 21, 12)
  )::uuid;

  BEGIN
    v_spend_result := public.spend_credits(
      v_user_id,
      1,
      v_idempotency_key,
      'store_spend',
      'quiz_lifeline',
      v_activation_id,
      jsonb_build_object(
        'kind', 'quiz_lifeline',
        'quiz_id', p_quiz_id,
        'question_id', p_question_id,
        'attempt_id', p_attempt_id,
        'play_mode', coalesce(p_play_mode, '')
      )
    );
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM ILIKE 'insufficient credit%' THEN
        SELECT up.credits INTO v_balance
        FROM public.user_progression up
        WHERE up.user_id = v_user_id;

        RETURN jsonb_build_object(
          'activated', false,
          'insufficient_credits', true,
          'new_balance', COALESCE(v_balance, 0),
          'credits_spent', 0,
          'options', '[]'::jsonb
        );
      END IF;
      RAISE;
  END;

  INSERT INTO public.quiz_lifeline_activations (
    id, user_id, attempt_id, quiz_id, question_id, revealed_options
  ) VALUES (
    v_activation_id, v_user_id, p_attempt_id, p_quiz_id, p_question_id, v_options
  );

  RETURN jsonb_build_object(
    'activated', true,
    'already_activated', false,
    'new_balance', (v_spend_result->>'new_balance')::INTEGER,
    'credits_spent', 1,
    'options', v_options
  );
EXCEPTION
  WHEN unique_violation THEN
    SELECT *
    INTO v_existing
    FROM public.quiz_lifeline_activations qla
    WHERE qla.user_id = v_user_id
      AND qla.attempt_id = p_attempt_id
      AND qla.question_id = p_question_id;

    SELECT up.credits INTO v_balance
    FROM public.user_progression up
    WHERE up.user_id = v_user_id;

    RETURN jsonb_build_object(
      'activated', true,
      'already_activated', true,
      'new_balance', COALESCE(v_balance, 0),
      'credits_spent', 0,
      'options', COALESCE(v_existing.revealed_options, '[]'::jsonb)
    );
END;
$$;

REVOKE ALL ON FUNCTION public.activate_emoji_quiz_lifeline(UUID, TEXT, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_emoji_quiz_lifeline(UUID, TEXT, UUID, TEXT) TO authenticated;

COMMENT ON FUNCTION public.activate_emoji_quiz_lifeline IS
  'Deducts 1 credit (idempotent per attempt+question) to unlock MC options. Solo guided questions (1–N) are rejected server-side.';

NOTIFY pgrst, 'reload schema';
