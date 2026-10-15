import { http } from "./http.js";

export const authApi = {
  requestSignupOtp: (name, email) => http.post("/auth/signup/request-otp", { name, email }),
  verifySignup: (email, otp) => http.post("/auth/signup/verify", { email, otp }),
  requestLoginOtp: (email) => http.post("/auth/login/request-otp", { email }),
  verifyLogin: (email, otp) => http.post("/auth/login/verify", { email, otp }),
  logout: () => http.post("/auth/logout"),
  me: () => http.get("/auth/me"),
};
