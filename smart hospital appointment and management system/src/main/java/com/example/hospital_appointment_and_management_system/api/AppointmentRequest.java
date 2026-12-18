package com.example.hospital_appointment_and_management_system.api;

import java.time.LocalDateTime;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record AppointmentRequest(
        @NotNull @Positive Long patientId,
        @NotNull @Positive Long doctorId,
        @NotNull LocalDateTime appointmentDateTime,
        boolean emergency) {
}
