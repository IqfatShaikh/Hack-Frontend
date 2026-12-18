'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  MapPin,
  UploadCloud,
  Video,
  X,
} from 'lucide-react';
import { Badge, Button, Card, Modal } from '../../../components/ui/index.js';
import { useCitizenAuth } from '../../../features/citizen/CitizenAuthContext.jsx';
import { CitizenShell } from '../../../features/citizen/CitizenShell.jsx';
import { incidentService } from '../../../features/incidents/incidentService.js';
import { getUserErrorMessage } from '../../../lib/apiError.js';

const ISSUE_CATEGORIES = [
  { value: 'WATER_LEAKAGE', label: 'Water Leakage' },
  { value: 'DAMAGED_PIPELINE', label: 'Damaged Pipeline' },
  { value: 'SUSPECTED_CONTAMINATION', label: 'Suspected Contamination' },
  { value: 'FLOODING', label: 'Flooding / Overflow' },
  { value: 'OTHER', label: 'Other Water Issue' },
];

const LOCATION_PRESETS = [
  {
    id: 'loc-1',
    label: '100 Feet Road & 12th Main Junction, Indiranagar',
    lat: 12.9789,
    lng: 77.6412,
  },
  {
    id: 'loc-2',
    label: 'CMH Road Metro Crossing, Indiranagar',
    lat: 12.9784,
    lng: 77.6408,
  },
  {
    id: 'loc-3',
    label: '6th Cross HAL 2nd Stage Tank Point',
    lat: 12.9742,
    lng: 77.6388,
  },
];

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

function ReportIssueFormContent() {
  const { user } = useCitizenAuth();
  const searchParams = useSearchParams();
  const initialCat = searchParams.get('category');

  const [category, setCategory] = useState(
    ISSUE_CATEGORIES.some((c) => c.value === initialCat) ? initialCat : 'WATER_LEAKAGE'
  );
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState(LOCATION_PRESETS[0].label);
  const [latitude, setLatitude] = useState(String(LOCATION_PRESETS[0].lat));
  const [longitude, setLongitude] = useState(String(LOCATION_PRESETS[0].lng));
  const [locationSource, setLocationSource] = useState('MANUAL');
  const [incidentDate, setIncidentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [localityId, setLocalityId] = useState(String(user?.localityId || '1'));
  const [remarks, setRemarks] = useState('');
  const [photoPreview, setPhotoPreview] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [retryingUpload, setRetryingUpload] = useState(false);
  const [createdIncident, setCreatedIncident] = useState(null);
  const [mediaUploadedCount, setMediaUploadedCount] = useState(0);

  useEffect(() => {
    if (user?.localityId) {
      setLocalityId(String(user.localityId));
    }
  }, [user?.localityId]);

  useEffect(() => {
    if (initialCat && ISSUE_CATEGORIES.some((c) => c.value === initialCat)) {
      setCategory(initialCat);
    }
  }, [initialCat]);

  const handleUseBrowserGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setSubmitError('Browser GPS is unavailable on this device. Enter coordinates manually.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocationSource('GPS');
        setSubmitError('');
      },
      () => {
        setSubmitError('Location permission denied or unavailable. Using manual coordinates.');
      }
    );
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((prev) => ({ ...prev, photo: 'Photo size must not exceed 10 MB.' }));
      return;
    }
    setErrors((prev) => ({ ...prev, photo: undefined }));
    setPhotoPreview({
      file,
      name: file.name,
      sizeKb: Math.round(file.size / 1024),
      url: URL.createObjectURL(file),
    });
  };

  const handleVideoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_VIDEO_BYTES) {
      setErrors((prev) => ({ ...prev, video: 'Video size must not exceed 50 MB.' }));
      return;
    }
    setErrors((prev) => ({ ...prev, video: undefined }));
    setVideoPreview({
      file,
      name: file.name,
      sizeKb: Math.round(file.size / 1024),
      url: URL.createObjectURL(file),
    });
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!description.trim() || description.trim().length < 10) {
      nextErrors.description = 'Please enter at least 10 characters describing the issue.';
    }
    if (!address.trim() || address.trim().length < 3) {
      nextErrors.address = 'Location address is required (min 3 characters).';
    }
    const latNum = Number(latitude);
    const lngNum = Number(longitude);
    if (Number.isNaN(latNum) || latNum < -90 || latNum > 90) {
      nextErrors.latitude = 'Latitude must be between -90 and 90.';
    }
    if (Number.isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
      nextErrors.longitude = 'Longitude must be between -180 and 180.';
    }
    if (!incidentDate) {
      nextErrors.incidentDate = 'Observed date is required.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitError('');
    setUploadError('');
    if (validateForm()) {
      setConfirmOpen(true);
    }
  };

  const collectSelectedFiles = () => {
    const files = [];
    if (photoPreview?.file) files.push(photoPreview.file);
    if (videoPreview?.file) files.push(videoPreview.file);
    return files;
  };

  const handleConfirmSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');
    setUploadError('');
    setCreatedIncident(null);
    setMediaUploadedCount(0);

    const combinedDescription = [
      description.trim(),
      remarks.trim() ? `Remarks: ${remarks.trim()}` : '',
      incidentDate ? `Observed Date: ${incidentDate}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    let newIncident;
    try {
      const res = await incidentService.createIncident({
        category,
        description: combinedDescription.slice(0, 3000),
        address: address.trim(),
        latitude: Number(latitude),
        longitude: Number(longitude),
        locationSource,
        ...(user?.localityId ? {} : { localityId: Number(localityId || 1) }),
        source: 'CITIZEN_APP',
      });
      newIncident = res?.data?.incident;
      setCreatedIncident(newIncident);
      setConfirmOpen(false);
    } catch (err) {
      setSubmitError(getUserErrorMessage(err));
      setConfirmOpen(false);
      setSubmitting(false);
      return;
    }

    const files = collectSelectedFiles();
    if (files.length > 0 && newIncident?.id) {
      try {
        const uploadRes = await incidentService.uploadIncidentMedia(newIncident.id, {
          files,
          evidenceStage: 'REPORT',
        });
        setMediaUploadedCount(uploadRes?.data?.media?.length ?? files.length);
      } catch (err) {
        // Explicit warning: incident saved, media upload failed (never falsely report evidence succeeded)
        setUploadError(
          `Incident #${newIncident.id} was created, but media upload failed: ${getUserErrorMessage(err)}`
        );
      }
    }

    setSubmitting(false);
  };

  const handleRetryEvidenceUpload = async () => {
    const files = collectSelectedFiles();
    if (!createdIncident?.id || files.length === 0 || retryingUpload) {
      return;
    }
    setRetryingUpload(true);
    setUploadError('');
    try {
      const uploadRes = await incidentService.uploadIncidentMedia(createdIncident.id, {
        files,
        evidenceStage: 'REPORT',
      });
      setMediaUploadedCount(uploadRes?.data?.media?.length ?? files.length);
    } catch (err) {
      setUploadError(
        `Evidence upload retry failed for Incident #${createdIncident.id}: ${getUserErrorMessage(err)}`
      );
    } finally {
      setRetryingUpload(false);
    }
  };

  return (
    <>
      {submitError && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#DC2626]/35 bg-[#FEE2E2] p-4 text-xs text-[#991B1B]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Incident Submission Failed</p>
            <p className="mt-0.5">{submitError}</p>
          </div>
        </div>
      )}

      {createdIncident && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#16A34A]/35 bg-[#ECFDF5] p-4 text-sm text-[#0B1C30]">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
              <div>
                <p className="font-bold">
                  Incident #{createdIncident.id} Submitted Successfully
                </p>
                <p className="mt-0.5 text-xs text-[#38485D]">
                  Recorded in MySQL with category{' '}
                  <strong>{createdIncident.category}</strong> ({category}) at{' '}
                  <strong>{createdIncident.address}</strong>. Status:{' '}
                  <strong>{createdIncident.status}</strong>.
                  {mediaUploadedCount > 0 &&
                    ` ${mediaUploadedCount} media attachment(s) uploaded cleanly.`}
                </p>
              </div>
            </div>
            <Link href={`/citizen/my-complaints/${createdIncident.id}`}>
              <Button variant="primary" size="sm">
                Track Incident #{createdIncident.id}
              </Button>
            </Link>
          </div>

          {uploadError && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#FEF3C7] p-4 text-xs text-[#92400E]">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={retryingUpload}
                onClick={handleRetryEvidenceUpload}
              >
                <UploadCloud className="h-3.5 w-3.5" />
                {retryingUpload ? 'Retrying Upload...' : 'Retry Evidence Upload'}
              </Button>
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-5 p-6 lg:col-span-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B1C30]">
              Incident Details
            </h2>
            <p className="text-xs text-[#0B1C30]/70">
              Provide accurate issue category, description, and location details.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                Incident Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2.5 text-sm text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
              >
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                Observed Date
              </label>
              <input
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2.5 text-sm text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
              />
              {errors.incidentDate && (
                <p className="mt-1 text-xs text-rose-600">{errors.incidentDate}</p>
              )}
            </div>
          </div>

          {!user?.localityId && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
                Locality Zone
              </label>
              <select
                value={localityId}
                onChange={(e) => setLocalityId(e.target.value)}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2.5 text-sm text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
              >
                <option value="1">Indiranagar Zone 4</option>
                <option value="2">Koramangala Block 3</option>
                <option value="3">Whitefield Sector 2</option>
              </select>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
              Description *
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe visible pipeline damage, leak intensity, or water appearance..."
              className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2.5 text-sm text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-[#B7C8E1]/60 bg-[#EAF1FF] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#134074]">
                <MapPin className="h-4 w-4" />
                Location Selection ({locationSource})
              </span>
              <Button type="button" size="sm" variant="outline" onClick={handleUseBrowserGps}>
                Use Browser GPS
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {LOCATION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setAddress(preset.label);
                    setLatitude(String(preset.lat));
                    setLongitude(String(preset.lng));
                    setLocationSource('MANUAL');
                  }}
                  className="rounded-lg border border-[#B7C8E1] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0B1C30] hover:bg-[#EAF1FF]"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0B1C30]">
                Street Address / Landmark *
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-sm text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
              />
              {errors.address && <p className="mt-1 text-xs text-rose-600">{errors.address}</p>}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B1C30]">
                  Latitude Display
                </label>
                <input
                  type="text"
                  value={latitude}
                  onChange={(e) => {
                    setLatitude(e.target.value);
                    setLocationSource('MANUAL');
                  }}
                  className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 font-mono text-xs text-[#0B1C30]"
                />
                {errors.latitude && <p className="mt-1 text-xs text-rose-600">{errors.latitude}</p>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0B1C30]">
                  Longitude Display
                </label>
                <input
                  type="text"
                  value={longitude}
                  onChange={(e) => {
                    setLongitude(e.target.value);
                    setLocationSource('MANUAL');
                  }}
                  className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 font-mono text-xs text-[#0B1C30]"
                />
                {errors.longitude && <p className="mt-1 text-xs text-rose-600">{errors.longitude}</p>}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0B1C30]">
              Additional Remarks (Optional)
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Access instructions, nearby valve number, or landmark notes..."
              className="w-full rounded-xl border border-[#B7C8E1] bg-white px-3 py-2 text-sm text-[#0B1C30] focus:border-[#0B2545] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button type="submit" variant="primary" size="lg" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Review & Submit Report'}
            </Button>
          </div>
        </Card>

        <Card className="space-y-5 p-6">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B1C30]">
              Media Evidence Preview
            </h2>
            <p className="text-xs text-[#0B1C30]/70">
              Attach optional photo or short video evidence uploaded after incident creation.
            </p>
          </div>

          <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#EAF1FF] p-4">
            <label className="flex cursor-pointer flex-col items-center gap-2 text-center">
              <Camera className="h-6 w-6 text-[#134074]" />
              <span className="text-xs font-semibold text-[#0B1C30]">Upload Photo Evidence</span>
              <span className="text-[11px] text-[#0B1C30]/65">JPEG, PNG, WEBP up to 10 MB</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="hidden"
              />
            </label>
            {errors.photo && <p className="mt-2 text-xs text-rose-600">{errors.photo}</p>}

            {photoPreview && (
              <div className="mt-3 overflow-hidden rounded-lg border border-[#B7C8E1] bg-white p-2">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="truncate font-semibold text-[#0B1C30]">{photoPreview.name}</span>
                  <button
                    type="button"
                    onClick={() => setPhotoPreview(null)}
                    className="rounded p-0.5 text-rose-600 hover:bg-rose-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <img
                  src={photoPreview.url}
                  alt="Selected incident photo preview"
                  className="h-32 w-full rounded object-cover"
                />
              </div>
            )}
          </div>

          <div className="rounded-xl border border-dashed border-[#B7C8E1] bg-[#EAF1FF] p-4">
            <label className="flex cursor-pointer flex-col items-center gap-2 text-center">
              <Video className="h-6 w-6 text-[#134074]" />
              <span className="text-xs font-semibold text-[#0B1C30]">Upload Video Evidence</span>
              <span className="text-[11px] text-[#0B1C30]/65">MP4, MOV, WEBM up to 50 MB</span>
              <input
                type="file"
                accept="video/mp4,video/quicktime,video/webm"
                onChange={handleVideoChange}
                className="hidden"
              />
            </label>
            {errors.video && <p className="mt-2 text-xs text-rose-600">{errors.video}</p>}

            {videoPreview && (
              <div className="mt-3 overflow-hidden rounded-lg border border-[#B7C8E1] bg-white p-2">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="truncate font-semibold text-[#0B1C30]">{videoPreview.name}</span>
                  <button
                    type="button"
                    onClick={() => setVideoPreview(null)}
                    className="rounded p-0.5 text-rose-600 hover:bg-rose-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <video src={videoPreview.url} controls className="h-32 w-full rounded bg-black" />
              </div>
            )}
          </div>
        </Card>
      </form>

      <Modal
        isOpen={confirmOpen}
        onClose={() => !submitting && setConfirmOpen(false)}
        title="Confirm Incident Submission"
        subtitle="Please verify details before submitting to AQUANEX"
        footer={
          <>
            <Button variant="outline" size="sm" disabled={submitting} onClick={() => setConfirmOpen(false)}>
              Edit Details
            </Button>
            <Button variant="primary" size="sm" disabled={submitting} onClick={handleConfirmSubmit}>
              {submitting ? 'Submitting...' : 'Confirm & Submit'}
            </Button>
          </>
        }
      >
        <div className="space-y-2 text-xs">
          <p><strong>Category:</strong> {category.replace(/_/g, ' ')}</p>
          <p><strong>Date:</strong> {incidentDate}</p>
          <p><strong>Address:</strong> {address}</p>
          <p><strong>Coordinates ({locationSource}):</strong> {latitude}, {longitude}</p>
          <p><strong>Description:</strong> {description}</p>
          {remarks && <p><strong>Remarks:</strong> {remarks}</p>}
          <p><strong>Attachments:</strong> {photoPreview ? '1 photo' : '0 photos'}, {videoPreview ? '1 video' : '0 videos'}</p>
        </div>
      </Modal>
    </>
  );
}

export default function CitizenReportIssuePage() {
  return (
    <CitizenShell
      activeItemId="report-issue"
      title="Report a Water Issue"
      breadcrumbs={[{ label: 'Report an Issue' }]}
      headerRightSlot={<Badge variant="mint">Live Submission</Badge>}
    >
      <Suspense fallback={<div className="p-8 text-sm text-[#134074]">Loading report form...</div>}>
        <ReportIssueFormContent />
      </Suspense>
    </CitizenShell>
  );
}
