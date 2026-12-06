import { 
    ActionIcon,
    Box,
    Group,
    Modal, 
    Slider, 
    Stack,
    rem, 
} from "@mantine/core";
import { 
    useEffect, 
    useRef, 
    useState 
} from "react";
import { Html5Qrcode, Html5QrcodeResult } from "html5-qrcode";
import { IconMinus, IconPlus, IconX } from "@tabler/icons-react";
import { Scan } from '../utility'
import { useQRStore } from "../../zustand";

interface ScannerModalProps {
    opened: boolean;
    close: () => void;
}

export function ScannerModal({ opened, close }: ScannerModalProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const [ zoom, setZoom ] = useState(1);
    const setLink = useQRStore((state) => state.setLink);
    const closeRef = useRef(close);

    useEffect(() => {
        closeRef.current = close;
    }, [close]);

    useEffect(() => {
        if (!opened) return;

        let active = true;
        let stream: MediaStream | undefined;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas) return;

        const start = async () => {
            try {
                const mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
                if (!active) {
                    mediaStream.getTracks().forEach((track) => track.stop());
                    return;
                }
                stream = mediaStream;
                video.srcObject = stream;
                const scanner = new Html5Qrcode("qr-reader");

                const scan = async () => {
                    if (!active) return;
                    if (video.videoWidth && video.videoHeight) {
                        canvas.width = video.videoWidth;
                        canvas.height = video.videoHeight;
                        const context = canvas.getContext('2d');
                        if (context) {
                            context.drawImage(video, 0, 0);
                            const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg'));
                            if (active && blob) {
                                try {
                                    const file = new File([blob], "frame.jpg", { type: blob.type });
                                    const result: Html5QrcodeResult = await scanner.scanFileV2(file, false);
                                    if (active) {
                                        stream?.getTracks().forEach((track) => track.stop());
                                        setLink(result.decodedText);
                                        closeRef.current();
                                    }
                                    return;
                                } catch {
                                    // A frame may contain no readable QR code.
                                }
                            }
                        }
                    }
                    if (active) timer = setTimeout(scan, 100);
                };

                timer = setTimeout(scan, 100);
            } catch (error) {
                stream?.getTracks().forEach((track) => track.stop());
                if (active) console.error("Error starting the camera scanner", error);
            }
        };

        void start();

        return () => {
            active = false;
            clearTimeout(timer);
            stream?.getTracks().forEach((track) => track.stop());
            video.srcObject = null;
        };
    }, [opened, setLink]);

    return(
        <Modal.Root
            keepMounted
            opened={opened}
            onClose={close}
            fullScreen
            padding={0}
            centered
            transitionProps={{ transition: 'fade', duration: 200 }}
            >
            <Modal.Content>
                <Stack 
                    justify="center" 
                    align="center" 
                    h="100%"
                    pos="relative"
                    style={{
                        overflow: 'hidden'
                    }}
                    >
                    <Group
                        pos="absolute"
                        bottom={rem(50)}
                        w="100%"
                        justify="center"
                        align="center"
                        style={{
                            zIndex: 1000
                        }}
                        >
                        <IconMinus color="white"/>
                        <Slider 
                            label={null}
                            value={zoom} 
                            onChange={setZoom}
                            min={1}
                            max={5}
                            step={0.01}
                            size="xl"
                            w="50%"
                            style={{
                                zIndex: 1000
                            }}
                            />
                        <IconPlus color="white"/>
                    </Group>
                    <Box
                        pos="absolute"
                        h="100%"
                        w="100%"
                        style={{
                            zIndex: 10
                        }}
                        >
                        <Scan />
                    </Box>
                    <ActionIcon
                        pos="absolute"
                        right={rem(25)}
                        top={rem(25)}
                        onClick={close}
                        variant="light"
                        radius="xl"
                        c="white"
                        style={{
                            zIndex: 1000
                        }}
                        size="xl"
                        >
                        <IconX 
                            size={25}
                            />
                    </ActionIcon>
                    <video 
                        ref={videoRef} 
                        autoPlay
                        playsInline
                        style={{
                            height:'100%',
                            transform: `scale(${zoom})`
                        }} 
                        />
                    <canvas 
                        ref={canvasRef} 
                        style={{ display: 'none' }} 
                        />
                    <div 
                        id="qr-reader" 
                        style={{ display: 'none' }} 
                        />
                </Stack>
            </Modal.Content>
        </Modal.Root>
    )
}