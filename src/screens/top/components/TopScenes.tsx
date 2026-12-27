import { Activity, type ReactElement, useState } from 'react';

import { TOP_TAB_ROUTES } from '@app/constants/top-tab-routes';

import { TopCategoriesScreen } from '../TopCategoriesScreen';
import { TopStreamsScreen } from '../TopStreamsScreen';

interface TopScenesProps {
  index: number;
  header: ReactElement;
}

/**
 * UIKit collapses the large title only with a scroll view at the root of the
 * screen, so there is no wrapper view and the visible scene comes first.
 */
export function TopScenes({ index, header }: TopScenesProps) {
  const [visited, setVisited] = useState([index]);

  if (!visited.includes(index)) {
    setVisited([...visited, index]);
  }

  const order = [index, ...visited.filter(scene => scene !== index)];

  return (
    <>
      {order.map(scene => (
        <Activity
          key={TOP_TAB_ROUTES[scene]?.key}
          mode={scene === index ? 'visible' : 'hidden'}
        >
          {TOP_TAB_ROUTES[scene]?.key === 'categories' ? (
            <TopCategoriesScreen header={header} />
          ) : (
            <TopStreamsScreen header={header} />
          )}
        </Activity>
      ))}
    </>
  );
}
