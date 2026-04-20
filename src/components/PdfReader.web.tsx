import React from 'react';

export default function PdfReader({ url, onLoad }: any) {
  return (
    <iframe
      src={`${url}#toolbar=0&navpanes=0`}
      style={{ width: '100%', height: '100%', border: 'none' }}
      onLoad={onLoad}
    />
  );
}