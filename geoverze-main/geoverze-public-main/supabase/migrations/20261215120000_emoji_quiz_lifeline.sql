-- Emoji quiz Smart Lifeline — server-side credit deduction + idempotency per attempt/question.

CREATE TABLE IF NOT EXISTS public.quiz_lifeline_activations (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  attempt_id   UUID NOT NULL,
  quiz_id      TEXT NOT NULL,
  question_id  UUID NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT quiz_lifeline_activations_unique_attempt_question
    UNIQUE (user_id, attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS quiz_lifeline_activations_user_attempt_idx
  ON public.quiz_lifeline_activations (user_id, attempt_id);

ALTER TABLE public.quiz_lifeline_activations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS quiz_lifeline_activations_select_own ON public.quiz_lifeline_activations;
CREATE POLICY quiz_lifeline_activations_select_own
  ON public.quiz_lifeline_activations
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

REVOKE ALL ON TABLE public.quiz_lifeline_activations FROM PUBLIC, anon;
GRANT SELECT ON TABLE public.quiz_lifeline_activations TO authenticated;

CREATE OR REPLACE FUNCTION public.activate_emoji_quiz_lifeline(
  p_attempt_id  UUID,
  p_quiz_id     TEXT,
  p_question_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id         UUID;
  v_existing        public.quiz_lifeline_activations%ROWTYPE;
  v_balance         INTEGER;
  v_idempotency_key TEXT;
  v_spend_result    JSONB;
  v_activation_id   UUID;
  v_q_exists        BOOLEAN;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = 'P0001';
  END IF;

  IF p_attempt_id IS NULL OR p_quiz_id IS NULL OR p_question_id IS NULL THEN
    RAISE EXCEPTION 'attempt_id, quiz_id and question_id are required' USING ERRCODE = 'P0002';
  END IF;

  IF p_quiz_id NOT LIKE 'q-emo-%' THEN
    RAISE EXCEPTION 'Lifeline is only available for Emoji Fun quizzes' USING ERRCODE = 'P0003';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.quiz_questions qq
    WHERE qq.id = p_question_id
      AND qq.quiz_id = p_quiz_id
  )
  INTO v_q_exists;

  IF NOT v_q_exists THEN
    RAISE EXCEPTION 'Question not found for quiz' USING ERRCODE = 'P0004';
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
      'credits_spent', 0
    );
  END IF;

  SELECT up.credits
  INTO v_balance
  FROM public.user_progression up
  WHERE up.user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'user_progression row not found' USING ERRCODE = 'P0005';
  END IF;

  IF v_balance < 1 THEN
    RETURN jsonb_build_object(
      'activated', false,
      'insufficient_credits', true,
      'new_balance', v_balance,
      'credits_spent', 0
    );
  END IF;

  v_idempotency_key := 'lifeline:' || p_attempt_id::text || ':' || p_question_id::text;
  v_activation_id := gen_random_uuid();

  v_spend_result := public.spend_credits(
    v_user_id,
    1,
    v_idempotency_key,
    'store_spend',
    'quiz_lifeline',
    v_activation_id,
    jsonb_build_object(
      'kind', 'emoji_quiz_lifeline',
      'quiz_id', p_quiz_id,
      'question_id', p_question_id,
      'attempt_id', p_attempt_id
    )
  );

  INSERT INTO public.quiz_lifeline_activations (
    id, user_id, attempt_id, quiz_id, question_id
  ) VALUES (
    v_activation_id, v_user_id, p_attempt_id, p_quiz_id, p_question_id
  );

  RETURN jsonb_build_object(
    'activated', true,
    'already_activated', false,
    'new_balance', (v_spend_result->>'new_balance')::INTEGER,
    'credits_spent', 1
  );
EXCEPTION
  WHEN unique_violation THEN
    SELECT up.credits INTO v_balance
    FROM public.user_progression up
    WHERE up.user_id = v_user_id;

    RETURN jsonb_build_object(
      'activated', true,
      'already_activated', true,
      'new_balance', COALESCE(v_balance, 0),
      'credits_spent', 0
    );
END;
$$;

REVOKE ALL ON FUNCTION public.activate_emoji_quiz_lifeline(UUID, TEXT, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.activate_emoji_quiz_lifeline(UUID, TEXT, UUID) TO authenticated;

COMMENT ON FUNCTION public.activate_emoji_quiz_lifeline IS
  'Deducts 1 credit (idempotent per attempt+question) to unlock MC options on Emoji Fun quizzes.';