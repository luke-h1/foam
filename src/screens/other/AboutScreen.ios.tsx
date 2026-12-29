import { StyleSheet } from 'react-native';

import {
  Form,
  Host,
  LabeledContent,
  RNHostView,
  Section,
  Text as NativeText,
} from '@expo/ui/swift-ui';

import { FormNavigationRow } from '@app/components/form-navigation-row/FormNavigationRow';
import { openLicenseList } from '@app/lib/legal';
import { openLinkInBrowser } from '@app/utils/browser/openLinkInBrowser';

import { AboutIdentity } from './components/AboutIdentity';
import { useAboutDetails } from './hooks/use-about-details';

export function AboutScreen() {
  const { websiteUrl, statusPageUrl, version, build, otaLabel } =
    useAboutDetails();

  return (
    <Host style={styles.host}>
      <Form>
        <Section>
          <RNHostView matchContents>
            <AboutIdentity />
          </RNHostView>
          <FormNavigationRow
            label='Website'
            onPress={() => openLinkInBrowser(websiteUrl)}
          />
          <FormNavigationRow
            label='Status'
            onPress={() => openLinkInBrowser(statusPageUrl)}
          />
          <FormNavigationRow
            label='Licenses'
            onPress={() => openLicenseList('Licenses')}
          />
        </Section>

        <Section>
          <LabeledContent label='Version'>
            <NativeText>{version}</NativeText>
          </LabeledContent>
          <LabeledContent label='Build'>
            <NativeText>{build}</NativeText>
          </LabeledContent>
          <LabeledContent label='Update'>
            <NativeText>{otaLabel}</NativeText>
          </LabeledContent>
        </Section>
      </Form>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
  },
});
