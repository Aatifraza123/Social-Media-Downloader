import React, { useState, useRef } from 'react';
import UrlInput from '../components/UrlInput';
import MediaPreview from '../components/MediaPreview';
import QualitySelector from '../components/QualitySelector';
import DownloadProgress from '../components/DownloadProgress';
import PremiumContent from '../components/PremiumContent';
import { useAnalyzeUrl, useStartDownload } from '../hooks/useDownloads';

export default function Downloader() {
  const [metadata, setMetadata] = useState(null);
  const [activeDownloadId, setActiveDownloadId] = useState(null);
  const [activeFormatKey, setActiveFormatKey] = useState(null);
  const [resetCount, setResetCount] = useState(0);
  const lastAnalyzedUrl = useRef(null);

  const analyzeMutation = useAnalyzeUrl();
  const downloadMutation = useStartDownload();

  const handleAnalyze = async (url) => {
    // Prevent duplicate analysis of the same URL
    if (analyzeMutation.isPending || url === lastAnalyzedUrl.current) {
      return;
    }

    lastAnalyzedUrl.current = url;
    setActiveDownloadId(null);
    setActiveFormatKey(null);
    setMetadata(null);
    
    try {
      const result = await analyzeMutation.mutateAsync(url);
      if (result?.success) {
        setMetadata(result.data);
      }
    } catch (error) {
      // Error is already handled by the mutation's onError
      lastAnalyzedUrl.current = null;
    }
  };

  const handleDownload = async (formatOption) => {
    if (!metadata || downloadMutation.isPending) return;

    const key = formatOption.formatId || `${formatOption.quality}-${formatOption.format}`;
    setActiveFormatKey(key);

    try {
      const result = await downloadMutation.mutateAsync({
        url: metadata.originalUrl,
        platform: metadata.platform,
        format: formatOption.format,
        quality: formatOption.quality,
        formatId: formatOption.formatId,
      });

      if (result?.success && result.data?.downloadId) {
        setActiveDownloadId(result.data.downloadId);
      }
    } catch (error) {
      // Error is already handled by the mutation's onError
    } finally {
      setActiveFormatKey(null);
    }
  };

  // Called when the file download finishes: resets the entire UI back to clean initial state
  const handleDownloadComplete = () => {
    setTimeout(() => {
      setActiveDownloadId(null);
      setMetadata(null);
      setActiveFormatKey(null);
      lastAnalyzedUrl.current = null;
      setResetCount((prev) => prev + 1); // Triggers URL input clear
    }, 1200);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto py-2">
      {/* Search Input Bar (Centered & prominent) */}
      <div className="max-w-2xl mx-auto">
        <UrlInput
          onAnalyze={handleAnalyze}
          isLoading={analyzeMutation.isPending}
          resetSignal={resetCount}
        />
      </div>

      {/* Progress State */}
      {activeDownloadId && (
        <div className="max-w-2xl mx-auto">
          <DownloadProgress
            downloadId={activeDownloadId}
            onComplete={handleDownloadComplete}
          />
        </div>
      )}

      {/* Preview Card */}
      {metadata && !activeDownloadId && (
        <div className="max-w-2xl mx-auto">
          <MediaPreview metadata={metadata} />
        </div>
      )}

      {/* Quality Options */}
      {metadata && metadata.availableFormats?.length > 0 && !activeDownloadId && (
        <div className="max-w-2xl mx-auto">
          <QualitySelector
            formats={metadata.availableFormats}
            onDownload={handleDownload}
            isDownloading={downloadMutation.isPending}
            activeFormatKey={activeFormatKey}
          />
        </div>
      )}

      {/* Premium SaaS Landing Features & Architecture Content */}
      <PremiumContent />
    </div>
  );
}
