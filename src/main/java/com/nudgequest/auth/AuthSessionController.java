package com.nudgequest.auth;

import java.time.Instant;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.nudgequest.user.AppUser;
import com.nudgequest.user.UserRepository;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@RestController
@RequestMapping("/api")
public class AuthSessionController {

    private final UserRepository users;

    public AuthSessionController(UserRepository users) {
        this.users = users;
    }

    @GetMapping("/csrf")
    public void csrf() {
    }

    @GetMapping("/auth/me")
    public AuthController.AuthResponse me(Authentication authentication) {
        AppUser user = users.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new org.springframework.security.core.userdetails.UsernameNotFoundException(
                        "Account not found"));
        return new AuthController.AuthResponse(
                user.getId(), user.getDisplayName(), user.getEmail(), user.getXp(), user.getJoinedAt());
    }

    @PostMapping("/auth/logout")
    public org.springframework.http.ResponseEntity<Void> logout(
            HttpServletRequest request, HttpServletResponse response, Authentication authentication) {
        new SecurityContextLogoutHandler().logout(request, response, authentication);
        return org.springframework.http.ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
