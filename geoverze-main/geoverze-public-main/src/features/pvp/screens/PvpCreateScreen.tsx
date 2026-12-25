import { useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { RoomCreateQuizPicker } from "@/features/play/components/RoomCreateQuizPicker";
import { rememberPlayExitOrigin } from "@/features/play/exit";
import { createPvpRoom } from "../data/pvpRoomApi";

/** /play/pvp/create — browse categories, pick a quiz, create a private room. */
export function PvpCreateScreen() {
  const navigate = useNavigate();
  const { category } = useSearch({ from: "/ggaming/pvp/create" });
  const [creatingId, setCreatingId] = useState<string | null>(null);

  const createRoom = async (quizId: string) => {
    setCreatingId(quizId);
    try {
      const state = await createPvpRoom(quizId);
      if (category) rememberPlayExitOrigin({ categoryId: category, mode: "pvp" });
      navigate({
        to: "/ggaming/pvp/room",
        search: { room: state.room.id, code: state.room.room_code, category },
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create room");
    } finally {
      setCreatingId(null);
    }
  };

  return (
    <RoomCreateQuizPicker
      hubTo="/ggaming/pvp"
      createTo="/ggaming/pvp/create"
      category={category}
      metaChip="Create PvP room"
      headline="Choose a quiz category"
      subtitle="Open Draw & Guess or GeoSus for their own rooms, or browse quiz categories like Ggaming — then select the set both players will run. You will receive a room code to share after creation."
      creatingId={creatingId}
      onSelectQuiz={(quizId) => void createRoom(quizId)}
    />
  );
}