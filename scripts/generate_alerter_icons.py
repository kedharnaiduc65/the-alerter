import math
import struct
import zlib
import os

def create_png(width, height, rgba_data):
    """Write an uncompressed or zlib-compressed 32-bit RGBA PNG."""
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)

    header = b'\x89PNG\r\n\x1a\n'
    ihdr = chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0))

    raw_lines = bytearray()
    for y in range(height):
        raw_lines.append(0) # filter type 0 (None)
        start = y * width * 4
        raw_lines.extend(rgba_data[start:start + width * 4])

    idat = chunk(b'IDAT', zlib.compress(bytes(raw_lines), 9))
    iend = chunk(b'IEND', b'')
    return header + ihdr + idat + iend

def render_alerter_icon(size, is_foreground_only=False, is_background_only=False):
    """
    Renders THE ALERTER official blue gradient ringing bell icon.
    size: output square dimension (e.g. 48, 72, 96, 144, 192, 512)
    is_foreground_only: transparent background (for adaptive foreground)
    is_background_only: gradient background only (for adaptive background)
    """
    # Render at 2x for antialiasing
    scale = 2
    w = size * scale
    h = size * scale
    buf = bytearray(w * h * 4)

    # Color palette
    # Blue gradient: Top-Left (2, 132, 199) #0284C7 to Bottom-Right (30, 58, 138) #1E3A8A
    c_top = (14, 165, 233)   # Sky 500
    c_bot = (30, 58, 138)   # Blue 900
    c_mid = (37, 99, 235)   # Blue 600

    cx = w / 2.0
    cy = h / 2.0

    # For adaptive foreground, bell should fit comfortably inside the 66% safe zone
    # If size is full app launcher icon (legacy), bell occupies ~62% of size
    target_scale = 0.52 if is_foreground_only else 0.58
    bell_h = h * target_scale
    bell_w = bell_h * 0.9

    for y in range(h):
        ny = y / float(h)
        for x in range(w):
            nx = x / float(w)
            idx = (y * w + x) * 4

            # 1. Background
            if is_foreground_only:
                r, g, b, a = 0, 0, 0, 0
            else:
                # Diagonal gradient with subtle radial glow
                t = (nx * 0.4 + ny * 0.6)
                bg_r = int(c_top[0] * (1 - t) + c_bot[0] * t)
                bg_g = int(c_top[1] * (1 - t) + c_bot[1] * t)
                bg_b = int(c_top[2] * (1 - t) + c_bot[2] * t)
                r, g, b, a = bg_r, bg_g, bg_b, 255

            if not is_background_only:
                # 2. Bell & Waves rendering (White #FFFFFF)
                # Shift coordinates relative to center
                dx = x - cx
                dy = y - (cy + bell_h * 0.02) # slightly centered

                in_bell = False
                alpha_cov = 0.0

                # A. Top Loop / Handle:
                # Loop center: cy - bell_h*0.42
                loop_cy = -bell_h * 0.40
                dist_loop = math.hypot(dx, dy - loop_cy)
                loop_r_outer = bell_h * 0.12
                loop_r_inner = bell_h * 0.055
                if loop_r_inner <= dist_loop <= loop_r_outer and dy <= loop_cy + loop_r_outer * 0.6:
                    in_bell = True

                # Top crown cap
                cap_cy = -bell_h * 0.31
                if abs(dx) <= bell_h * 0.11 and abs(dy - cap_cy) <= bell_h * 0.035:
                    in_bell = True

                # B. Bell Main Body:
                # Top narrow waist flares down to wide brim
                # y goes from cap_cy (-0.28) to bottom rim (0.24)
                y_rel = dy / bell_h
                if -0.30 <= y_rel <= 0.22:
                    # Normalized t from 0 (top) to 1 (bottom rim)
                    t_body = (y_rel - (-0.30)) / 0.52
                    # Smooth flare curve: starts at width 0.16, expands gradually, then flares rapidly at bottom
                    w_profile = bell_h * (0.13 + 0.12 * (t_body ** 1.8) + 0.23 * (t_body ** 4.5))
                    if abs(dx) <= w_profile:
                        in_bell = True

                # C. Bottom Rim (rounded torus):
                rim_y = 0.23 * bell_h
                rim_hw = bell_h * 0.46
                rim_thick = bell_h * 0.05
                if abs(dy - rim_y) <= rim_thick:
                    # check if inside rim width
                    if abs(dx) <= rim_hw:
                        in_bell = True

                # D. Clapper / Bell Ball:
                clapper_cy = 0.28 * bell_h
                clapper_r = bell_h * 0.09
                if math.hypot(dx, dy - clapper_cy) <= clapper_r:
                    in_bell = True

                # E. Acoustic Sound Waves (Ringing sound waves on left and right):
                # Concentric arcs at distance from bell center
                wave_cy = -0.05 * bell_h
                wave_dist = math.hypot(dx, dy - wave_cy)
                # Angle from horizontal
                angle = math.atan2(dy - wave_cy, abs(dx)) # 0 is right, pi/2 is down, -pi/2 is up

                if abs(angle) <= math.radians(45):
                    # Outer wave 1
                    w1_r = bell_h * 0.64
                    w1_th = bell_h * 0.045
                    if abs(wave_dist - w1_r) <= w1_th and abs(dx) >= bell_h * 0.42:
                        in_bell = True

                    # Outer wave 2
                    w2_r = bell_h * 0.82
                    w2_th = bell_h * 0.040
                    if abs(wave_dist - w2_r) <= w2_th and abs(dx) >= bell_h * 0.55:
                        in_bell = True

                if in_bell:
                    # Pure white bell with soft shine
                    r, g, b, a = 255, 255, 255, 255

            buf[idx] = r
            buf[idx + 1] = g
            buf[idx + 2] = b
            buf[idx + 3] = a

    # Downscale by 2x (box filter averaging 4 pixels)
    out = bytearray(size * size * 4)
    for y in range(size):
        for x in range(size):
            r_sum = g_sum = b_sum = a_sum = 0
            for sy in range(2):
                for sx in range(2):
                    src_idx = ((y * 2 + sy) * w + (x * 2 + sx)) * 4
                    r_sum += buf[src_idx]
                    g_sum += buf[src_idx + 1]
                    b_sum += buf[src_idx + 2]
                    a_sum += buf[src_idx + 3]

            dst_idx = (y * size + x) * 4
            out[dst_idx] = r_sum // 4
            out[dst_idx + 1] = g_sum // 4
            out[dst_idx + 2] = b_sum // 4
            out[dst_idx + 3] = a_sum // 4

    return create_png(size, size, out)

def main():
    print("Generating official THE ALERTER bell icon assets...")
    app_res = '/app/applet/android/app/src/main/res'
    wear_res = '/app/applet/android/wear/src/main/res'

    # Densities: (folder_suffix, launcher_size, adaptive_layer_size)
    densities = [
        ('mdpi', 48, 108),
        ('hdpi', 72, 162),
        ('xhdpi', 96, 216),
        ('xxhdpi', 144, 324),
        ('xxxhdpi', 192, 432),
    ]

    for suffix, size, adapt_size in densities:
        dir_path = os.path.join(app_res, f'mipmap-{suffix}')
        os.makedirs(dir_path, exist_ok=True)

        # 1. Full Launcher icon (PNG)
        icon_png = render_alerter_icon(size, is_foreground_only=False)
        with open(os.path.join(dir_path, 'ic_launcher.png'), 'wb') as f:
            f.write(icon_png)
        with open(os.path.join(dir_path, 'ic_launcher_round.png'), 'wb') as f:
            f.write(icon_png)

        # 2. Adaptive layers
        fore_png = render_alerter_icon(adapt_size, is_foreground_only=True)
        with open(os.path.join(dir_path, 'ic_launcher_adaptive_fore.png'), 'wb') as f:
            f.write(fore_png)

        back_png = render_alerter_icon(adapt_size, is_background_only=True)
        with open(os.path.join(dir_path, 'ic_launcher_adaptive_back.png'), 'wb') as f:
            f.write(back_png)

        print(f"  [OK] Generated mipmap-{suffix} (ic_launcher.png {size}x{size}, adaptive {adapt_size}x{adapt_size})")

    # Fastlane / Store 512x512 icon
    fastlane_dir = '/app/applet/android/fastlane/metadata/android/en-US/images'
    os.makedirs(fastlane_dir, exist_ok=True)
    fastlane_png = render_alerter_icon(512, is_foreground_only=False)
    with open(os.path.join(fastlane_dir, 'icon.png'), 'wb') as f:
        f.write(fastlane_png)
    print("  [OK] Generated Fastlane store icon 512x512")

    # Web public icon
    web_public = '/app/applet/public'
    with open(os.path.join(web_public, 'icon.png'), 'wb') as f:
        f.write(fastlane_png)
    with open(os.path.join(web_public, 'alerter_bell_icon.png'), 'wb') as f:
        f.write(fastlane_png)
    print("  [OK] Updated Web public icons (icon.png & alerter_bell_icon.png)")

if __name__ == '__main__':
    main()
