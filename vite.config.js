
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
     input: {
  main: "index.html",
  school: "school.html",
  teacher: "teacher.html",
  liveClass: "live-class.html",
  careers: "careers.html",
  activateAccount: "activate-account.html"
     }
    }
  }
});
