import express from "express";
import { load } from "./src/loaders/index.js";

// Builds the express app without listening, so tests can use it directly.
export async function createApp() {
  return load(express());
}
