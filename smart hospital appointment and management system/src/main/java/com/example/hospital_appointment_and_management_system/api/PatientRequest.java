package com.example.hospital_appointment_and_management_system.api;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record PatientRequest(
        @NotBlank String name,
        @NotBlank @Email String email,
        @NotBlank String phone) {
}
