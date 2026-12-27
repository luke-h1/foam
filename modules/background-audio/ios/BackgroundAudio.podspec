Pod::Spec.new do |s|
  s.name           = 'BackgroundAudio'
  s.version        = '1.0.0'
  s.summary        = 'Keeps stream audio playing in the background.'
  s.description    = 'Holds the playback audio session and shows the stream in Now Playing with play and pause controls while the app is in the background.'
  s.license        = { type: 'BSD-3-Clause' }
  s.authors        = 'Foam'
  s.homepage       = 'https://github.com/luke-h1/foam.git'
  s.platforms      = {
    :ios => '16.4'
  }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/luke-h1/foam.git', tag: "v#{s.version}" }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
