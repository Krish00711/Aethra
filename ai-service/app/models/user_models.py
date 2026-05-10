from pydantic import BaseModel
from typing import Optional, List
from enum import Enum


class FitnessGoal(str, Enum):
	fat_loss = "fat_loss"
	muscle_gain = "muscle_gain"
	recomposition = "recomposition"
	endurance = "endurance"
	flexibility = "flexibility"
	general_fitness = "general_fitness"


class ExperienceLevel(str, Enum):
	beginner = "beginner"
	intermediate = "intermediate"
	advanced = "advanced"


class WorkoutMode(str, Enum):
	gym = "gym"
	home = "home"
	both = "both"
	yoga = "yoga"
	zumba = "zumba"


class DietType(str, Enum):
	veg = "veg"
	non_veg = "non_veg"
	jain = "jain"
	vegan = "vegan"


class Region(str, Enum):
	north_indian = "north_indian"
	south_indian = "south_indian"
	east_indian = "east_indian"
	west_indian = "west_indian"
	pan_indian = "pan_indian"


class InjuryInfo(BaseModel):
	bodyPart: str
	severity: str
	description: Optional[str] = ""


class UserProfile(BaseModel):
	userId: str
	age: int
	gender: str
	height: float  # cm
	weight: float  # kg
	targetWeight: float
	fitnessGoal: FitnessGoal
	experienceLevel: ExperienceLevel
	workoutMode: WorkoutMode
	availableEquipment: List[str] = []
	weeklyWorkoutDays: int
	sessionDuration: int  # minutes
	dietType: DietType
	region: Region
	dailyFoodBudget: float  # INR
	injuries: List[InjuryInfo] = []
	allergies: List[str] = []
