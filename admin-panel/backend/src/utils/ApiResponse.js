import { MESSAGES } from "../constants/messages.js";

export class ApiResponse {
  constructor(statusCode, data = null, message = MESSAGES.OK) {
    this.success = statusCode < 400;
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
  }
}
