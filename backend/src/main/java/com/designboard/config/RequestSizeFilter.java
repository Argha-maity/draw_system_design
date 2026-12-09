package com.designboard.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** Rejects oversized bodies before they are parsed (MongoDB documents max out at 16 MB). */
@Component
public class RequestSizeFilter extends OncePerRequestFilter {
    static final long MAX_BYTES = 8L * 1024 * 1024;

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain)
            throws ServletException, IOException {
        boolean hasBody = "POST".equals(req.getMethod()) || "PUT".equals(req.getMethod());
        if (hasBody && req.getContentLengthLong() < 0) {
            res.sendError(HttpServletResponse.SC_LENGTH_REQUIRED);
        } else if (hasBody && req.getContentLengthLong() > MAX_BYTES) {
            res.sendError(413);
        } else {
            chain.doFilter(req, res);
        }
    }
}
