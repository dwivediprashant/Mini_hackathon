package com.example.hospital_appointment_and_management_system.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.example.hospital_appointment_and_management_system.api.DoctorRequest;
import com.example.hospital_appointment_and_management_system.api.DoctorResponse;
import com.example.hospital_appointment_and_management_system.exception.ConflictException;
import com.example.hospital_appointment_and_management_system.model.Doctor;
import com.example.hospital_appointment_and_management_system.model.Specialization;
import com.example.hospital_appointment_and_management_system.repository.DoctorRepository;
import com.example.hospital_appointment_and_management_system.repository.SpecializationRepository;

@Service
public class DoctorService {
    private final DoctorRepository doctorRepository;
    private final SpecializationRepository specializationRepository;

    @Autowired
    public DoctorService(DoctorRepository doctorRepository, SpecializationRepository specializationRepository) {
        this.doctorRepository = doctorRepository;
        this.specializationRepository = specializationRepository;
    }

    @Transactional
    public DoctorResponse register(DoctorRequest request) {
        String email = request.email().trim().toLowerCase();
        if (doctorRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("A doctor with this email already exists");
        }
        String specializationName = request.specialization().trim();
        Specialization specialization = specializationRepository.findByNameIgnoreCase(specializationName)
                .orElseGet(() -> specializationRepository.save(new Specialization(specializationName)));
        Doctor doctor = doctorRepository.save(new Doctor(request.name().trim(), email, specialization));
        return toResponse(doctor);
    }

    @Transactional(readOnly = true)
    public List<DoctorResponse> findAvailable(String specialization) {
        List<Doctor> doctors = specialization == null || specialization.isBlank()
                ? doctorRepository.findByAvailableTrueOrderByNameAsc()
                : doctorRepository.findByAvailableTrueAndSpecializationNameIgnoreCaseOrderByNameAsc(
                        specialization.trim());
        return doctors.stream().map(this::toResponse).toList();
    }

    private DoctorResponse toResponse(Doctor doctor) {
        return new DoctorResponse(doctor.getId(), doctor.getName(), doctor.getEmail(),
                doctor.getSpecialization().getName(), doctor.isAvailable());
    }
}
