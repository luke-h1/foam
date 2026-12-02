Pod::Spec.new do |s|
  s.name           = 'BenchProbe'
  s.version        = '1.0.0'
  s.summary        = 'Main-thread mount and display-link timing for the Nitro UI bench.'
  s.description    = 'A zero-size marker view stamps when the main thread applies its props, and a CADisplayLink stamps the next refresh, so the dev bench can measure an update to its presented frame.'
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

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
