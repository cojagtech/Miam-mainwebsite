import Joi from "joi";
import { ASSIGNABLE_ROLES } from "../constants/roles.js";

const role = Joi.string().valid(...ASSIGNABLE_ROLES);

export const listAccountsSchema = {
  query: Joi.object({ role }),
};

export const updateRoleSchema = {
  params: Joi.object({
    id: Joi.string().guid({ version: "uuidv4" }).required().messages({ "string.guid": "Invalid account id" }),
  }),
  body: Joi.object({
    role: role.required().messages({ "any.only": `Role must be one of: ${ASSIGNABLE_ROLES.join(", ")}` }),
  }),
};
