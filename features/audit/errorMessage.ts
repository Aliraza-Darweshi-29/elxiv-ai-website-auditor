import { fetchMessages, type FetchErrorCode } from "../fetch/fetchPage";

export function errorMessage(code: string | null) {
  if (code?.startsWith("HTTP_")) {
    return `The site returned an error (${code.slice(5)}).`;
  }

  return (
    fetchMessages[code as FetchErrorCode] ??
    "Something went wrong. Please try again."
  );
}
