import type { AndroidSymbol } from 'expo-symbols';

import { logger } from '@app/utils/logger';

interface AndroidSymbolBySfSymbol {
  [sfSymbolName: string]: AndroidSymbol;
}

const MAP: AndroidSymbolBySfSymbol = {
  'antenna.radiowaves.left.and.right': 'sensors',
  'arrow.clockwise': 'refresh',
  'arrow.down': 'arrow_downward',
  'arrow.down.app': 'system_update',
  'arrow.triangle.2.circlepath': 'sync',
  'arrow.up': 'arrow_upward',
  'arrow.up.circle': 'arrow_circle_up',
  'arrow.up.left': 'north_west',
  'arrow.up.right.square': 'open_in_new',
  'arrow.uturn.backward': 'undo',
  'arrow.uturn.left': 'undo',
  'arrowshape.turn.up.left': 'reply',
  at: 'alternate_email',
  'bolt.fill': 'bolt',
  'bolt.horizontal': 'bolt',
  'book.closed': 'book',
  'bubble.left.and.bubble.right': 'forum',
  'bubble.left.and.bubble.right.fill': 'forum',
  'chart.bar.xaxis': 'insert_chart',
  'checkmark.circle.fill': 'check_circle',
  'checkmark.seal': 'verified',
  'chevron.left': 'chevron_left',
  'chevron.right': 'chevron_right',
  'chevron.up': 'keyboard_arrow_up',
  'chevron.up.chevron.down': 'unfold_more',
  'circle.fill': 'circle',
  clock: 'schedule',
  cloud: 'cloud',
  'doc.on.doc': 'content_copy',
  'doc.text': 'description',
  ellipsis: 'more_horiz',
  'exclamationmark.circle': 'error',
  'exclamationmark.triangle': 'warning',
  externaldrive: 'storage',
  'eye.slash': 'visibility_off',
  'face.smiling': 'mood',
  flag: 'flag',
  'flame.fill': 'local_fire_department',
  // oxlint-disable-next-line anti-slop/no-shape-in-symbol-names -- "gearshape" is Apple's fixed SF Symbol name, not a naming choice
  gearshape: 'settings',
  'gift.fill': 'redeem',
  hammer: 'build',
  'hand.raised': 'front_hand',
  'hand.wave.fill': 'waving_hand',
  'heart.fill': 'favorite',
  highlighter: 'edit',
  'info.circle': 'info',
  key: 'key',
  ladybug: 'bug_report',
  link: 'link',
  'list.bullet': 'format_list_bulleted',
  'list.bullet.rectangle': 'list_alt',
  magnifyingglass: 'search',
  'megaphone.fill': 'campaign',
  message: 'chat',
  metronome: 'av_timer',
  'minus.circle.fill': 'remove_circle',
  'moon.zzz': 'bedtime',
  nosign: 'block',
  number: 'tag',
  paperplane: 'send',
  'pause.fill': 'pause',
  person: 'person',
  'person.2': 'group',
  'person.3.fill': 'groups',
  'person.crop.circle': 'account_circle',
  'person.crop.circle.badge.questionmark': 'person_search',
  photo: 'image',
  'photo.stack': 'photo_library',
  pin: 'push_pin',
  'pin.fill': 'push_pin',
  'pin.slash': 'push_pin',
  pip: 'picture_in_picture',
  'play.fill': 'play_arrow',
  'play.rectangle': 'smart_display',
  'play.tv.fill': 'live_tv',
  plus: 'add',
  'questionmark.circle': 'help',
  'rectangle.grid.1x2': 'view_agenda',
  'rectangle.split.2x1': 'splitscreen',
  scissors: 'content_cut',
  'seventv.badge.missing': 'help',
  shield: 'shield',
  'shield.fill': 'shield',
  'sidebar.left': 'view_sidebar',
  'slash.circle': 'block',
  sparkles: 'auto_awesome',
  'speaker.slash.fill': 'volume_off',
  'speaker.wave.2': 'volume_up',
  'speaker.wave.2.fill': 'volume_up',
  speedometer: 'speed',
  'square.and.arrow.down': 'download',
  'square.and.arrow.up': 'ios_share',
  'square.and.pencil': 'edit_square',
  'square.grid.2x2': 'grid_view',
  star: 'star',
  'star.fill': 'star',
  'star.slash': 'star_border',
  stethoscope: 'stethoscope',
  stv: 'extension',
  'text.bubble': 'chat_bubble',
  trash: 'delete',
  'trash.fill': 'delete',
  tv: 'tv',
  'wifi.slash': 'wifi_off',
  xmark: 'close',
  'xmark.circle.fill': 'cancel',
};

export function sfSymbolToAndroid(name: string): AndroidSymbol {
  const symbol = MAP[name];

  if (symbol) {
    return symbol;
  }

  if (__DEV__) {
    logger.main.warn(
      `[sfSymbolToAndroid] no Material symbol for SF Symbol "${name}"`,
    );
  }

  return 'circle';
}
