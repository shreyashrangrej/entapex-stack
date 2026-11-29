// Convex trusts the tokens Convex Auth signs (with JWT_PRIVATE_KEY, checked against JWKS).
export default {
  providers: [{ domain: process.env.CONVEX_SITE_URL, applicationID: "convex" }],
};
