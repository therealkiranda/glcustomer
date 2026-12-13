// After a successful sign in / registration: return to wherever the guest came from
// (Login → Register → success must close BOTH screens).
export function leaveAuth(navigation) {
  try {
    const routes = navigation.getState?.().routes || [];
    const authCount = routes.slice().reverse().findIndex(r => !['Login', 'Register'].includes(r.name));
    const pops = authCount > 0 ? authCount : 1;
    if (routes.length > pops) { navigation.pop(pops); return; }
  } catch {}
  navigation.replace('Main');
}
