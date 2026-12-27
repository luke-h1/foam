import { useState } from 'react';

import { StreamListLayoutMenu } from '@app/components/stream-list-layout-toggle/StreamListLayoutMenu';
import { TOP_TAB_ROUTES } from '@app/constants/top-tab-routes';

import { TopScenes } from './components/TopScenes';
import { TopSegmentedControl } from './components/TopSegmentedControl';

export function TopScreen() {
  const [index, setIndex] = useState<number>(0);
  const activeKey = TOP_TAB_ROUTES[index]?.key;

  return (
    <>
      <TopScenes
        index={index}
        header={<TopSegmentedControl index={index} onIndexChange={setIndex} />}
      />
      <StreamListLayoutMenu
        preference='browseListLayout'
        hidden={activeKey !== 'streams'}
      />
    </>
  );
}
