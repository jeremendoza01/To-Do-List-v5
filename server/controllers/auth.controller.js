import { authService, REFRESH_TOKEN_TTL_MS } from '../services/auth.service.js';

const REFRESH_COOKIE_NAME = 'refreshToken';

function getBaseCookieOptions() {
    const isProduction = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'none' : 'lax',
        ...(isProduction ? { partitioned: true } : {}),
        path: '/api/v1/auth',
    };
}

function setRefreshCookie(res, token) {
    res.cookie(REFRESH_COOKIE_NAME, token, {
        ...getBaseCookieOptions(),
        maxAge: REFRESH_TOKEN_TTL_MS,
    });
}

function clearRefreshCookie(res) {
    res.clearCookie(REFRESH_COOKIE_NAME, getBaseCookieOptions());
}

function extractClientMeta(req) {
    return {
        ipAddress: req.ip || req.socket?.remoteAddress || null,
        userAgent: req.get('user-agent') || null,
    };
}

export const authController = {
    async register(req, res, next) {
        try {
            const { username, password, firstName, lastName, first_name, last_name, email } = req.body || {};
            const result = await authService.register(
                {
                    username,
                    password,
                    firstName: firstName ?? first_name,
                    lastName: lastName ?? last_name,
                    email,
                },
                extractClientMeta(req)
            );

            setRefreshCookie(res, result.refreshToken);
            return res
                .status(201)
                .location(`/api/v1/users/${result.user.id}`)
                .json({
                    data: {
                        accessToken: result.accessToken,
                        user: result.user,
                    },
                });
        } catch (err) {
            return next(err);
        }
    },

    async login(req, res, next) {
        try {
            const { username, email, password } = req.body || {};
            const result = await authService.login(
                { username, email, password },
                extractClientMeta(req)
            );

            setRefreshCookie(res, result.refreshToken);
            return res.status(200).json({
                data: {
                    accessToken: result.accessToken,
                    user: result.user,
                },
            });
        } catch (err) {
            return next(err);
        }
    },

    async refresh(req, res, next) {
        try {
            const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
            const result = await authService.refresh(rawToken, extractClientMeta(req));

            setRefreshCookie(res, result.refreshToken);
            return res.status(200).json({
                data: {
                    accessToken: result.accessToken,
                    user: result.user,
                },
            });
        } catch (err) {
            clearRefreshCookie(res);
            return next(err);
        }
    },

    async logout(req, res, next) {
        try {
            const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
            const result = await authService.logout(rawToken);
            clearRefreshCookie(res);
            return res.status(200).json({ data: result });
        } catch (err) {
            clearRefreshCookie(res);
            return next(err);
        }
    },

    async me(req, res, next) {
        try {
            const user = await authService.getMe(req.user.sub);
            return res.status(200).json({ data: user });
        } catch (err) {
            return next(err);
        }
    },
};
