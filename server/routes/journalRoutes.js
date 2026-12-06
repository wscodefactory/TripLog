import express from "express";
import { deleteJournalEntry, getMyJournalEntries, saveJournalEntry } from "../controllers/journalController.js";

const router = express.Router();

router.get("/", getMyJournalEntries);
router.post("/", saveJournalEntry);
router.put("/:entryId", saveJournalEntry);
router.delete("/:entryId", deleteJournalEntry);

export default router;
