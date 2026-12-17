import React, { useEffect, useState } from "react";
import { Image, type ImageProps } from "expo-image";
import { getCachedImageUri, subscribeImageCache } from "@/utils/imageCache";

interface CachedImageProps extends Omit<ImageProps, "source"> {
  uri: string;
}

export function CachedImage({ uri, ...rest }: CachedImageProps) {
  const [resolvedUri, setResolvedUri] = useState(() => getCachedImageUri(uri));

  useEffect(() => {
    setResolvedUri(getCachedImageUri(uri));
    return subscribeImageCache(() => {
      setResolvedUri(getCachedImageUri(uri));
    });
  }, [uri]);

  return (
    <Image
      source={{ uri: resolvedUri }}
      cachePolicy="memory-disk"
      placeholder={require("../../assets/icon.png")}
      placeholderContentFit="contain"
      transition={200}
      {...rest}
    />
  );
}
