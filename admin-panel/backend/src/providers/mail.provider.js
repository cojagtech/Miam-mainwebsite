// Sends email. MAIL_TRANSPORT picks how:
//   smtp    — real delivery through nodemailer (required in production)
//   console — prints the message to the server log (local development)
//   memory  — keeps messages in `outbox` (tests)

import nodemailer from "nodemailer";
import { config } from "../config/env.js";
import { logger } from "../utils/logger.js";

const { transport, from, smtp } = config.mail;

const transporter =
  transport === "smtp"
    ? nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
      })
    : null;

const outbox = [];

export const mailProvider = {
  outbox,

  async send({ to, subject, text, html }) {
    if (transporter) {
      await transporter.sendMail({ from, to, subject, text, html });
      return;
    }
    if (transport === "memory") {
      outbox.push({ to, subject, text, html });
      return;
    }
    logger.info(`\n── email (console transport) ──\nTo: ${to}\nSubject: ${subject}\n\n${text}\n────────────────`);
  },
};
