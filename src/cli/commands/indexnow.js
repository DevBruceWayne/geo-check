import { submitIndexNow } from "../../indexnow.js";

export async function indexnow(options) {
  const { positionals, getFlagValue, getAllFlagValues, dryRun } = options;
  const host = getFlagValue("--host");
  const key = getFlagValue("--key");
  const keyLocation = getFlagValue("--key-location") || undefined;
  const urls = [...getAllFlagValues("--url"), ...positionals];

  try {
    const res = await submitIndexNow({ host, key, keyLocation, urls, dryRun });
    console.log(JSON.stringify(res, null, 2));
    return res.ok ? 0 : 1;
  } catch (err) {
    console.error(`IndexNow error: ${err.message}`);
    return 1;
  }
}
