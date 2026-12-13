# Appended to target/linux/qualcommax/image/ipq60xx.mk by the build workflow.
# Derived from ImmortalWrt's Device/redmi_ax5 (Qualcomm IPQ6000, 128MiB NAND).
# WiFi packages are disabled in .config. DEVICE_PACKAGES is intentionally left
# empty: the upstream ipq-wifi-redmi_ax5 calibration package does not exist in
# X-WRT feeds, and listing it makes mkimage's apk add fail at image time.
# Device-specific packages are supplied via CONFIG_TARGET_DEVICE_PACKAGES in
# the workflow instead (they are appended to this list).

define Device/redmi_ax5
	$(call Device/FitImage)
	$(call Device/UbiFit)
	DEVICE_VENDOR := Redmi
	DEVICE_MODEL := AX5
	BLOCKSIZE := 128k
	PAGESIZE := 2048
	SOC := ipq6000
	DEVICE_DTS_CONFIG := config@cp03-c1
	DEVICE_PACKAGES :=
	SUPPORTED_DEVICES += redmi,ax5
endef
TARGET_DEVICES += redmi_ax5
