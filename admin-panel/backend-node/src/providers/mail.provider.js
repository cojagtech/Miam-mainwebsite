// Sends email. MAIL_TRANSPORT picks how:
//   smtp    — real delivery through nodemailer (required in production)
//   console — prints the message to the server log (local development)

import nodemailer from "nodemailer";
import { config } from "../config/env.js";
import { logger } from "../utils/logger.js";

const { transport, smtp } = config.mail;

// MAIL_FROM may be just a display name ("Mïam Admin"); then send from the SMTP account.
const from = config.mail.from?.includes("@") ? config.mail.from : { name: config.mail.from, address: smtp.user };

const transporter =
  transport === "smtp"
    ? nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: smtp.secure,
        auth: smtp.user ? { user: smtp.user, pass: smtp.pass } : undefined,
      })
    : null;

export const mailProvider = {
  async send({ to, subject, text, html }) {
    if (transporter) {
      await transporter.sendMail({ from, to, subject, text, html });
      return;
    }
    logger.info(`\n── email (console transport) ──\nTo: ${to}\nSubject: ${subject}\n\n${text}\n────────────────`);
  },
};
