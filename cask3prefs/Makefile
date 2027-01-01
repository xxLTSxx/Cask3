# Modified for rootless iOS 15+
export THEOS_PACKAGE_SCHEME = rootless
ARCHS = arm64 arm64e
TARGET := iphone:clang:latest:15.0

include $(THEOS)/makefiles/common.mk

BUNDLE_NAME = cask3prefs

cask3prefs_FILES = $(shell find Sources -name '*.swift')
cask3prefs_INSTALL_PATH = /Library/PreferenceBundles
cask3prefs_SWIFT_BRIDGING_HEADER = cask3prefs-Bridging-Header.h
# Use the patched SDK stubs instead of the public Xcode SDK at link time.
CASK_PRIVATE_DIR ?= $(THEOS)/sdks/iPhoneOS16.5.sdk/System/Library/PrivateFrameworks
cask3prefs_LDFLAGS += -F$(CASK_PRIVATE_DIR)
cask3prefs_PRIVATE_FRAMEWORKS = Preferences SpringBoardServices

include $(THEOS_MAKE_PATH)/bundle.mk
