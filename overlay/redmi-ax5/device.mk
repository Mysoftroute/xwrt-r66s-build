# Appended to target/linux/qualcommax/image/ipq60xx.mk by the build workflow.
# Derived from ImmortalWrt's Device/redmi_ax5 (Qualcomm IPQ6000, 128MiB NAND).
# WiFi packages are disabled in .config; the device still carries the upstream
# calibration package name so the generated DEVICE_PACKAGES symbol exists.

define Device/redmi_ax5
	$(call Device/FitImage)
	$(call Device/UbiFit)
	DEVICE_VENDOR := Redmi
	DEVICE_MODEL := AX5
	BLOCKSIZE := 128k
	PAGESIZE := 2048
	SOC := ipq6000
	DEVICE_DTS_CONFIG := config@cp03-c1
	DEVICE_PACKAGES := ipq-wifi-redmi_ax5
	SUPPORTED_DEVICES += redmi,ax5
endef
TARGET_DEVICES += redmi_ax5
