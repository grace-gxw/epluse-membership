/* E+E Members Club · runtime config
   DATA_MODE
     'local-demo'  Stamp card + staff tools run on a localStorage stand-in for the database.
                   Single browser only, no real accounts, NOT secure. For previews and design work.
     'none'        No database. The card page shows its "not available here" state.
     'supabase'    Reserved. Not implemented yet: see docs/SUPABASE.md.
   Never put secret keys in this file: it is served to every visitor. */
window.EE_CONFIG = {
  DATA_MODE: 'local-demo',
  DEMO_STAFF: false            // true = this browser acts as staff (stamping, redeeming) in local-demo mode
};
