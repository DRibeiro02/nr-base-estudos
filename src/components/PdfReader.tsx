import React from 'react';
import Pdf from 'react-native-pdf';

export default function PdfReader({ url, onLoadComplete, onPageChanged, onError, style }: any) {
  return (
    <Pdf
      source={{ uri: url, cache: true }}
      onLoadComplete={onLoadComplete}
      onPageChanged={onPageChanged}
      onError={onError}
      style={style}
      horizontal={true}
      enablePaging={true}
    />
  );
}