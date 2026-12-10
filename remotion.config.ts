import { Config } from "@remotion/cli/config";

Config.setChromiumOpenGlRenderer("swangle");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setVideoBitrate("10M");
Config.setOverwriteOutput(true);
