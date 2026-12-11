#
# Copyright (C) 2026 X-WRT build overlay
#
# This is free software, licensed under the Apache License, Version 2.0 .
#

include $(TOPDIR)/rules.mk

PKG_NAME:=xwrt-sensor-panel
PKG_VERSION:=1.0
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0
PKG_MAINTAINER:=X-WRT build overlay

include $(INCLUDE_DIR)/package.mk

define Package/xwrt-sensor-panel
  SECTION:=luci
  CATEGORY:=LuCI
  TITLE:=Overview panel for CPU frequency, temperature and usage
  DEPENDS:=+luci-base +luci-mod-status
  PKGARCH:=all
endef

define Package/xwrt-sensor-panel/description
  Adds a panel to the LuCI overview page showing real-time CPU frequency,
  CPU temperature, Wi-Fi temperature and CPU usage.
endef

define Build/Prepare
endef

define Build/Configure
endef

define Build/Compile
endef

define Package/xwrt-sensor-panel/install
	$(INSTALL_DIR) $(1)/usr/libexec
	$(INSTALL_BIN) ./files/xwrt-sensor-info $(1)/usr/libexec/xwrt-sensor-info
	$(INSTALL_DIR) $(1)/usr/share/rpcd/acl.d
	$(INSTALL_DATA) ./files/luci-xwrt-sensors.json $(1)/usr/share/rpcd/acl.d/luci-xwrt-sensors.json
	$(INSTALL_DIR) $(1)/www/luci-static/resources/view/status/include
	$(INSTALL_DATA) ./files/15_sensors.js $(1)/www/luci-static/resources/view/status/include/15_sensors.js
endef

$(eval $(call BuildPackage,xwrt-sensor-panel))
