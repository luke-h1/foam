import type { ComponentType } from 'react';

import { Redirect } from 'expo-router';

let NitroBenchRoute: ComponentType = function NitroBenchUnavailable() {
  return <Redirect href='/tabs/settings' />;
};

if (
  process.env.EXPO_PUBLIC_APP_VARIANT === 'development' ||
  process.env.EXPO_PUBLIC_APP_VARIANT === 'internal' ||
  process.env.EXPO_PUBLIC_APP_VARIANT === 'e2e'
) {
  NitroBenchRoute =
    require('@app/screens/dev-tools/NitroBenchScreen').NitroBenchScreen;
}

export default NitroBenchRoute;
