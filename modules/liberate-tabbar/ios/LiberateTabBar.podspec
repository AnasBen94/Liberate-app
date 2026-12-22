Pod::Spec.new do |s|
  s.name           = 'LiberateTabBar'
  s.version        = '1.0.0'
  s.summary        = 'Barre d’onglets Liquid Glass de Liberate'
  s.description    = 'Barre d’onglets flottante en SwiftUI, avec le Liquid Glass d’iOS 26 (repli en matériau flou avant).'
  s.license        = 'UNLICENSED'
  s.author         = 'Liberate'
  s.homepage       = 'https://github.com/AnasBen94/liberate-app'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/AnasBen94/liberate-app.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
