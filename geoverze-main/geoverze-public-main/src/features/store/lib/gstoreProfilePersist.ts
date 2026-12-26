import { mapAuthError, oauthCallbackUrl, rememberAuthRedirect } from "@/features/auth/lib/oauth";
import { bumpProfileEpoch, sessionIdentityFromProfile } from "@/features/profile/lib/profileIdentity";
import { refreshCurrentProfile } from "@/lib/supabase/auth-sync";
import { supabase } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";
import { useProfileStore } from "@/stores/profileStore";

import {
  gstoreProfileChanges,
  normalizeGstoreProfileForm,
  phoneFromAuthUser,
  type GstoreProfileValues,
} from "./gstoreProfileForm.ts";

export async function persistGstoreProfile(args: {
  userId: string;
  original: GstoreProfileValues;
  values: GstoreProfileValues;
}): Promise<{ saved: GstoreProfileValues; notes: string[] }> {
  const { userId, original, values } = args;
  const changes = gstoreProfileChanges(original, values);
  const notes: string[] = [];

  if (changes.name !== undefined) {
    const previousCache = useProfileStore.getState();
    const previousSession = useAuthStore.getState().user;
    bumpProfileEpoch();
    previousCache.update({ displayName: changes.name });
    if (previousSession && previousSession.id === userId) {
      useAuthStore.getState().setSession(
        sessionIdentityFromProfile(
          { id: userId, email: previousSession.email },
          {
            displayName: changes.name,
            username: previousCache.username,
            country: previousCache.country,
            avatarId: previousCache.avatarId,
            avatarUrl: previousCache.avatarUrl,
          },
        ),
      );
    }

    const { error } = await supabase
      .from("profiles")
      .update({ display_name: changes.name })
      .eq("id", userId);

    if (error) {
      bumpProfileEpoch();
      previousCache.update({
        displayName: previousCache.displayName,
        username: previousCache.username,
        bio: previousCache.bio,
        country: previousCache.country,
        joinedAt: previousCache.joinedAt,
        avatarId: previousCache.avatarId,
        avatarUrl: previousCache.avatarUrl,
        ownerId: previousCache.ownerId,
        loaded: previousCache.loaded,
        status: previousCache.status,
        loadError: previousCache.loadError,
      });
      if (previousSession) useAuthStore.getState().setSession(previousSession);
      throw new Error("Could not save your name. Nothing was changed.");
    }

    await supabase.auth.updateUser({ data: { display_name: changes.name } });
    notes.push("Name updated.");
  }

  if (changes.phone !== undefined) {
    const { error } = await supabase.auth.updateUser({ data: { phone: changes.phone } });
    if (error) throw new Error(mapAuthError(error.message, error.code));
    notes.push(changes.phone ? "Phone updated." : "Phone number removed.");
  }

  if (changes.email) {
    rememberAuthRedirect("/gstore/account/profile");
    const { data, error } = await supabase.auth.updateUser(
      { email: changes.email },
      { emailRedirectTo: oauthCallbackUrl() },
    );
    if (error) throw new Error(mapAuthError(error.message, error.code));
    const confirmed = (data.user?.email ?? "").toLowerCase() === changes.email.toLowerCase();
    if (confirmed) {
      const current = useAuthStore.getState().user;
      if (current && current.id === userId) {
        useAuthStore.getState().setSession({ ...current, email: data.user?.email ?? changes.email });
      }
      notes.push("Email updated.");
    } else {
      notes.push(
        "Check your inbox to confirm the new email. Your current email stays active until then.",
      );
    }
  }

  bumpProfileEpoch();
  refreshCurrentProfile();
  const { data: latest } = await supabase.auth.getUser();
  const latestUser = latest.user && latest.user.id === userId ? latest.user : null;
  const saved = normalizeGstoreProfileForm({
    name: changes.name ?? values.name,
    phone: latestUser ? phoneFromAuthUser(latestUser) : (changes.phone ?? values.phone),
    email: latestUser?.email ?? useAuthStore.getState().user?.email ?? original.email,
  });

  return { saved, notes: notes.length ? notes : ["Profile updated."] };
}