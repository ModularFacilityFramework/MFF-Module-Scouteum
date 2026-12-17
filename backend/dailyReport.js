// Scouteum's part of core's daily report (user's order, 17/12/2026) - see "A
// module's part of the daily report" in docs/MFF-Core_module-core-api.md.
// Core calls build() for the day that ended. Scouteum holds nothing yet (the
// instrument is not connected and nothing writes to its table), so the answer
// is null and core lists the module under "Nothing to report".
async function build() {
  return null;
}

// Never lets a fault here stop the module; an older core has no daily report.
module.exports = function registerDailyReport(coreApi) {
  try {
    if (coreApi.registerDailyReport) coreApi.registerDailyReport(build, { area: 'data' });
  } catch (err) {
    console.error('[scouteum] Daily report not registered:', err);
  }
};
