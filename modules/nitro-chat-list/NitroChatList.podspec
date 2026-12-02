Pod::Spec.new do |s|
  s.name           = 'NitroChatList'
  s.version        = '1.0.0'
  s.summary        = 'A native UICollectionView chat list as a Nitro hybrid view.'
  s.description    = 'Renders Foam chat rows as attributed text in self-sizing UICollectionView cells, fed with flat row descriptors from JavaScript through Nitro view props, for the dev Nitro UI bench.'
  s.license        = { type: 'BSD-3-Clause' }
  s.authors        = 'Foam'
  s.homepage       = 'https://github.com/luke-h1/foam.git'
  s.platforms      = {
    :ios => '16.4',
    :tvos => '16.4'
  }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/luke-h1/foam.git', tag: "v#{s.version}" }
  s.static_framework = true

  s.source_files = "ios/**/*.{h,m,mm,swift,hpp,cpp}"

  load File.join(__dir__, 'nitrogen', 'generated', 'ios', 'NitroChatList+autolinking.rb')
  add_nitrogen_files(s)
end
