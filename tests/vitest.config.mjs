export default {
  define: {
    "import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY": JSON.stringify("fixture"),
  },
  test: {
    include: ["tests/*.test.mjs"],
    environment: "jsdom",
    restoreMocks: true,
    unstubGlobals: true,
  },
};
