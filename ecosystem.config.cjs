module.exports = {
  apps: [
    {
      name: "iac-drift",
      script: "dist/cli.js",
      args: "--config ./iac-drift.yaml --log-format json",

      // One-shot: run on schedule, do not restart after the process exits.
      cron_restart: "0 * * * *",
      autorestart: false,
      watch: false,

      // Prefix each log line with a timestamp.
      time: true,
    },
  ],
};
