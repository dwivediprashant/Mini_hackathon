package com.example.hospital_appointment_and_management_system.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpStatus;

import com.example.hospital_appointment_and_management_system.api.DoctorRequest;
import com.example.hospital_appointment_and_management_system.api.DoctorResponse;
import com.example.hospital_appointment_and_management_system.service.DoctorService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/doctors")
public class DoctorController {
    private final DoctorService doctorService;

    @Autowired
    public DoctorController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DoctorResponse register(@Valid @RequestBody DoctorRequest request) {
        return doctorService.register(request);
    }

    @GetMapping
    public List<DoctorResponse> findAvailable(
            @RequestParam(required = false) String specialization) {
        return doctorService.findAvailable(specialization);
    }
}
