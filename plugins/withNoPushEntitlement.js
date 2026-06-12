// Free Apple personal teams can't use the Push Notifications capability.
// expo-notifications adds the `aps-environment` entitlement, which blocks
// signing on a personal team. Hydrome only uses LOCAL notifications, which
// don't need this entitlement — so strip it. Place AFTER expo-notifications
// in the app.json plugins list. Remove this (and re-add the capability) when
// moving to a paid Apple Developer account that supports remote push.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = function withNoPushEntitlement(config) {
  return withEntitlementsPlist(config, (cfg) => {
    delete cfg.modResults['aps-environment'];
    return cfg;
  });
};
