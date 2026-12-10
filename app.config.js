const DEFAULT_API_BASE_URL = "http://localhost:8000/v1";

module.exports = ({ config }) => {
  const rawBaseUrl =
    process.env.EXPO_PUBLIC_API_BASE_URL || DEFAULT_API_BASE_URL;

  return {
    ...config,
    extra: {
      apiBaseUrl: rawBaseUrl.replace(/\/+$/, ""),
    },
  };
};
