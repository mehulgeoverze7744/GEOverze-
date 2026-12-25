import { useNavigate, useSearch } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { GeoButton } from "@/components/shared";
import { RoomCreateQuizPicker } from "@/features/play/components/RoomCreateQuizPicker";
import { rememberPlayExitOrigin } from "@/features/play/exit";
import { createMultiplayerRoom } from "../data/multiplayerRoomApi";
import {
  DEFAULT_MULTIPLAYER_CAPACITY,
  MULTIPLAYER_CAPACITY_OPTIONS,
  type MultiplayerCapacity,
} from "../types";

/** /play/multiplayer/create — categories, quiz, capacity, then create a private room. */
export function MultiplayerCreateScreen() {
  const navigate = useNavigate();
  const { category } = useSearch({ from: "/ggaming/multiplayer/create" });
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const [maxPlayers, setMaxPlayers] = useState<MultiplayerCapacity>(DEFAULT_MULTIPLAYER_CAPACITY);

  const createRoom = async (quizId: string) => {
    setCreatingId(quizId);
    try {
      const state = await createMultiplayerRoom(quizId, maxPlayers);
      if (category) rememberPlayExitOrigin({ categoryId: category, mode: "multiplayer" });
      navigate({
        to: "/ggaming/multiplayer/room",
        search: { room: state.room.id, code: state.room.room_code, category },
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create room");
    } finally {
      setCreatingId(null);
    }
  };

  const capacityPicker = (
    <div className="game-surface rounded-2xl p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-[0.95rem] font-semibold tracking-tight text-foreground">
        <Users className="h-4 w-4 text-bronze" strokeWidth={1.9} aria-hidden />
        Room capacity
      </h2>
      <p className="mt-2 text-[0.82rem] leading-relaxed text-foreground/60">
        Minimum three players required to start. Default is six seats. Applies when you pick a quiz
        below.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {MULTIPLAYER_CAPACITY_OPTIONS.map((size) => (
          <GeoButton
            key={size}
            variant={maxPlayers === size ? "solid" : "dark"}
            size="md"
            onClick={() => setMaxPlayers(size)}
          >
            {size} players
          </GeoButton>
        ))}
      </div>
    </div>
  );

  return (
    <RoomCreateQuizPicker
      hubTo="/ggaming/multiplayer"
      createTo="/ggaming/multiplayer/create"
      category={category}
      metaChip="Create multiplayer room"
      headline="Choose a quiz category"
      subtitle="Open Draw & Guess or GeoSus for their own rooms, or browse quiz categories like Ggaming — choose a quiz, set capacity, and share your room code."
      creatingId={creatingId}
      onSelectQuiz={(quizId) => void createRoom(quizId)}
      beforeQuizGrid={category ? capacityPicker : undefined}
    />
  );
}