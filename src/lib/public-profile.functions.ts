import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { fetchPublicBio } from "./public-profile.server";
import { USERNAME_PATTERN } from "./username";

export const getPublicBio = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ username: z.string().max(100) }).parse(d))
  .handler(async ({ data }) => {
    const username = data.username.toLowerCase();
    if (!USERNAME_PATTERN.test(username)) return null;
    return fetchPublicBio(username);
  });
