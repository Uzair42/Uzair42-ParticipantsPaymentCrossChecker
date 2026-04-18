export { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";

// Return local auth route instead of external OAuth portal
export const getLoginUrl = () => {
  return "/auth";
};
