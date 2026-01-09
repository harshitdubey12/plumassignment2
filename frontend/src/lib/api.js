import axios from "axios";

const baseURL = import.meta.env.VITE_API_BASE_URL || "";

export const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json"
  }
});

export async function processText(text) {
  try {
    const { data } = await api.post("/api/process", { text });
    return data;
  } catch (error) {
    console.error("Error processing text:", error);
    throw error;
  }
}

export async function processImage(file) {
  try {
    const form = new FormData();
    form.append("file", file);
    // For file uploads, create a new axios instance without default JSON header
    // so axios can automatically set multipart/form-data with boundary
    // If baseURL is empty (using proxy), we just use /api/process
    const url = baseURL ? `${baseURL}/api/process` : '/api/process';
    const { data } = await axios.post(url, form);
    return data;
  } catch (error) {
    console.error("Error processing image:", error);
    throw error;
  }
}
