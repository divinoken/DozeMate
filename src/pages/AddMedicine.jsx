import React from 'react';
import { ArrowLeft, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import AddMedicineForm from '../components/AddMedicineForm';

const AddMedicine = () => {
    return (
        <div className='max-w-2xl mx-auto space-y-6 animate-in fade-in duration-500'>
            <header className='flex items-center gap-4 mb-8'>
                <Link to='/medicines' className='p-2 bg-card hover:bg-accent rounded-full transition-colors text-muted-foreground hover:text-foreground shadow-sm border border-border'>
                    <ArrowLeft size={24} />
                </Link>
                <div>
                    <h1 className='text-3xl font-bold text-foreground flex items-center gap-2'>
                        <PlusCircle className="text-primary" size={28} />
                        Add Medicine
                    </h1>
                    <p className='text-muted-foreground mt-1'>Enter the details of your new prescription or supplement.</p>
                </div>
            </header>
            <AddMedicineForm />
        </div>
    );
};

export default AddMedicine;
