// The apps that open from Acadence. Each one has its own secret, so a leak in
// one app cannot be used to sign in to another.
const clean = (url) => (url || "").trim().replace(/\/+$/, "");

export const APPS = {
  codevanta: {
    url: () => clean(process.env.CODEVANTA_URL) || "https://codevanta-five.vercel.app",
    secret: () => process.env.CODEVANTA_SSO_SECRET,
    link: (base, code) => `${base}/sso#code=${code}`,
  },
  voca: {
    url: () => clean(process.env.VOCA_URL) || "https://mockinterviewerai.netlify.app",
    secret: () => process.env.VOCA_SSO_SECRET,
    usesResumes: true,
    link: (base, code) => `${base}/sso#code=${code}`,
  },
  resume: {
    url: () =>
      clean(process.env.RESUME_URL) ||
      "https://resumeanalyzergit-vlkyxcbk6tkehnc5yf5bcd.streamlit.app",
    secret: () => process.env.RESUME_SSO_SECRET,
    usesResumes: true,
    // Streamlit runs on the server and can only read the query string.
    link: (base, code) => `${base}/?code=${code}`,
  },
};

export const getApp = (name) =>
  Object.prototype.hasOwnProperty.call(APPS, name) ? APPS[name] : null;
