import axios from "axios";
import API_BASE_URL from "../config";

/** Calls the Acadence API as the signed-in learner and returns the reply: `await api("post", "/plan", {...})`. */
export async function api(method, path, data, options = {}) {
  const token = localStorage.getItem("token");
  const { data: reply } = await axios({
    method,
    url: `${API_BASE_URL}/api${path}`,
    data,
    ...options,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...options.headers },
  });
  return reply;
}

/** What to tell the learner when a call fails. */
export const messageOf = (error) => error.response?.data?.message || "We couldn't reach the server. Please try again.";
