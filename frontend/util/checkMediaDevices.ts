export const checkMediaDevices = async () => {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
        return stream.getAudioTracks().length > 0 && stream.getVideoTracks().length > 0;
    } catch (e) {
        console.error('Media devices are not available', e);
        return false;
    }
};
